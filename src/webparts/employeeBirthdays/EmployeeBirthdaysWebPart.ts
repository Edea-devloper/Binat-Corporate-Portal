import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import {
  type IPropertyPaneConfiguration,
  PropertyPaneTextField
} from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { IReadonlyTheme } from '@microsoft/sp-component-base';
import { MSGraphClientV3 } from '@microsoft/sp-http';

import * as strings from 'EmployeeBirthdaysWebPartStrings';
import EmployeeBirthdays from './components/EmployeeBirthdays';
import { IEmployeeBirthdaysProps } from './components/IEmployeeBirthdaysProps';
import { PropertyFieldListPicker, PropertyFieldListPickerOrderBy } from '@pnp/spfx-property-controls/lib/PropertyFieldListPicker';

export interface IEmployeeBirthdaysWebPartProps {
  title: string;
  listId: string;
  emptyStateText: string;
}

export default class EmployeeBirthdaysWebPart extends BaseClientSideWebPart<IEmployeeBirthdaysWebPartProps> {

  private _isDarkTheme: boolean = false;
  private _environmentMessage: string = '';
  private _graphClient: MSGraphClientV3 | null = null;

  public render(): void {
    const element: React.ReactElement<IEmployeeBirthdaysProps> = React.createElement(
      EmployeeBirthdays,
      {
        title: this.properties.title || "ימי הולדת החודש",
        listId: this.properties.listId,
        context: this.context,
        graphClient: this._graphClient || undefined,
        isDarkTheme: this._isDarkTheme,
        environmentMessage: this._environmentMessage,
        userDisplayName: this.context.pageContext.user.displayName,
        emptyStateText: this.properties.emptyStateText || "אין ימי הולדת החודש"
      }
    );

    this.domElement.style.height = '100%';
    this.domElement.style.display = 'flex';
    this.domElement.style.flexDirection = 'column';
    this.domElement.style.flex = '1 1 auto';

    ReactDom.render(element, this.domElement);
  }

  protected onInit(): Promise<void> {
    return super.onInit()
      .then(() => this.context.msGraphClientFactory.getClient('3'))
      .then(client => { this._graphClient = client; })
      .catch(() => undefined)
      .then(() => this._getEnvironmentMessage())
      .then(message => {
      this._environmentMessage = message;
    });
  }

  private _getEnvironmentMessage(): Promise<string> {
    if (!!this.context.sdks.microsoftTeams) { // running in Teams, office.com or Outlook
      return this.context.sdks.microsoftTeams.teamsJs.app.getContext()
        .then(context => {
          let environmentMessage: string = '';
          switch (context.app.host.name) {
            case 'Office': // running in Office
              environmentMessage = this.context.isServedFromLocalhost ? strings.AppLocalEnvironmentOffice : strings.AppOfficeEnvironment;
              break;
            case 'Outlook': // running in Outlook
              environmentMessage = this.context.isServedFromLocalhost ? strings.AppLocalEnvironmentOutlook : strings.AppOutlookEnvironment;
              break;
            case 'Teams': // running in Teams
            case 'TeamsModern':
              environmentMessage = this.context.isServedFromLocalhost ? strings.AppLocalEnvironmentTeams : strings.AppTeamsTabEnvironment;
              break;
            default:
              environmentMessage = strings.UnknownEnvironment;
          }

          return environmentMessage;
        });
    }

    return Promise.resolve(this.context.isServedFromLocalhost ? strings.AppLocalEnvironmentSharePoint : strings.AppSharePointEnvironment);
  }

  protected onThemeChanged(currentTheme: IReadonlyTheme | undefined): void {
    if (!currentTheme) {
      return;
    }

    this._isDarkTheme = !!currentTheme.isInverted;
    const {
      semanticColors
    } = currentTheme;

    if (semanticColors) {
      this.domElement.style.setProperty('--bodyText', semanticColors.bodyText || null);
      this.domElement.style.setProperty('--link', semanticColors.link || null);
      this.domElement.style.setProperty('--linkHovered', semanticColors.linkHovered || null);
    }

  }

  protected onDispose(): void {
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    // The property-controls package carries its own SPFx type dependency.
    const propertyContext = this.context as never;
    return {
      pages: [
        {
          header: {
            description: strings.PropertyPaneDescription
          },
          groups: [
            {
              groupName: strings.BasicGroupName,
              groupFields: [
                PropertyPaneTextField('title', {
                  label: "Enter the Webpart Title"
                }),
                PropertyFieldListPicker('listId', {
                  label: 'Select Document Library',
                  selectedList: this.properties.listId,
                  includeHidden: false,
                  orderBy: PropertyFieldListPickerOrderBy.Title,
                  disabled: false,
                  onPropertyChange: this.onPropertyPaneFieldChanged.bind(this),
                  properties: this.properties,
                  context: propertyContext,
                  key: 'listPickerFieldId',
                  baseTemplate: 100
                }),
                PropertyPaneTextField('emptyStateText', {
                  label: "Enter Message When No Results",
                  multiline: true
                })
              ]
            }
          ]
        }
      ]
    };
  }
}
