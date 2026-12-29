import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import {
  type IPropertyPaneConfiguration,
  PropertyPaneTextField,
  PropertyPaneSlider,
  PropertyPaneDropdown
} from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { MSGraphClientV3 } from '@microsoft/sp-http';
import { IReadonlyTheme } from '@microsoft/sp-component-base';
import { SPComponentLoader } from '@microsoft/sp-loader';
import { PropertyFieldListPicker, PropertyFieldListPickerOrderBy } from '@pnp/spfx-property-controls/lib/PropertyFieldListPicker';

import * as strings from 'PhonebookWebPartStrings';
import Phonebook from './components/Phonebook';
import { IPhonebookProps } from './components/IPhonebookProps';

export interface IPhonebookWebPartProps {
  title: string;
  listId: string;
  pageSize: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export default class PhonebookWebPart extends BaseClientSideWebPart<IPhonebookWebPartProps> {

  private _isDarkTheme: boolean = false;
  private _environmentMessage: string = '';
  private _graphClient: MSGraphClientV3 | undefined;
  public render(): void {
    const element: React.ReactElement<IPhonebookProps> = React.createElement(
      Phonebook,
      {
        context: this.context,
        graphClient: this._graphClient,
        listId: this.properties.listId,
        title: this.properties.title || "ספר טלפונים ארגוני",
        pageSize: this.properties.pageSize || 12,
        sortBy: this.properties.sortBy || "displayName",
        sortDirection: this.properties.sortDirection || "asc",
      }
    );

    ReactDom.render(element, this.domElement);
  }

  protected onInit(): Promise<void> {
    SPComponentLoader.loadCss("https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css");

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
    return {
      pages: [
        {
          header: {
            description: strings.PropertyPaneDescription
          },
          groups: [
            {
              groupName: "הגדרות ספר טלפונים",
              groupFields: [
                PropertyPaneTextField('title', {
                  label: "Enter the webpart title"
                }),
                PropertyFieldListPicker('listId', {
                  label: 'Select Employee Directory list',
                  selectedList: this.properties.listId,
                  includeHidden: false,
                  orderBy: PropertyFieldListPickerOrderBy.Title,
                  disabled: false,
                  onPropertyChange: this.onPropertyPaneFieldChanged.bind(this),
                  properties: this.properties,
                  // The property-controls package carries its own SPFx type dependency.
                  context: this.context as never,
                  key: 'employeeDirectoryListPicker',
                  baseTemplate: 100
                }),
                PropertyPaneSlider('pageSize', {
                  label: "Number of employees per page",
                  min: 3,
                  max: 60,
                  step: 3,
                  value: this.properties.pageSize || 12
                }),
                PropertyPaneDropdown('sortBy', {
                  label: "מיון לפי שדה",
                  selectedKey: this.properties.sortBy || "displayName",
                  options: [
                    { key: 'displayName', text: 'שם מלא' },
                    { key: 'givenName', text: 'שם פרטי' },
                    { key: 'surname', text: 'שם משפחה' },
                    { key: 'department', text: 'מחלקה' },
                    { key: 'jobTitle', text: 'תפקיד' },
                    { key: 'companyName', text: 'חברה' }
                  ]
                }),
                PropertyPaneDropdown('sortDirection', {
                  label: "סדר מיון",
                  selectedKey: this.properties.sortDirection || "asc",
                  options: [
                    { key: 'asc', text: 'עולה' },
                    { key: 'desc', text: 'יורד' }
                  ]
                })
              ]
            }
          ]
        }
      ]
    };
  }
}
